package com.platform.platform.repo;

import com.platform.platform.entity.Message;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

public interface MessageRepository extends JpaRepository<Message, Integer> {

    /** Every message in both directions between two people, oldest first. */
    @Query("select m from Message m where "
            + "(m.senderId = :me and m.senderRole = :myRole and m.recipientId = :otherId and m.recipientRole = :otherRole) "
            + "or (m.senderId = :otherId and m.senderRole = :otherRole and m.recipientId = :me and m.recipientRole = :myRole) "
            + "order by m.createdAt asc, m.id asc")
    List<Message> conversation(@Param("me") Integer me,
                               @Param("myRole") String myRole,
                               @Param("otherId") Integer otherId,
                               @Param("otherRole") String otherRole);

    /** Everything this user sent or received, newest first: one page is enough to build the thread list. */
    @Query("select m from Message m where "
            + "(m.senderId = :me and m.senderRole = :myRole) "
            + "or (m.recipientId = :me and m.recipientRole = :myRole) "
            + "order by m.createdAt desc, m.id desc")
    List<Message> inbox(@Param("me") Integer me, @Param("myRole") String myRole);

    long countByRecipientIdAndRecipientRoleAndReadAtIsNull(Integer recipientId, String recipientRole);

    @Modifying
    @Transactional
    @Query("update Message m set m.readAt = :now where m.senderId = :otherId and m.senderRole = :otherRole "
            + "and m.recipientId = :me and m.recipientRole = :myRole and m.readAt is null")
    int markRead(@Param("me") Integer me,
                 @Param("myRole") String myRole,
                 @Param("otherId") Integer otherId,
                 @Param("otherRole") String otherRole,
                 @Param("now") LocalDateTime now);

    List<Message> findByRecipientIdAndRecipientRoleOrderByCreatedAtDesc(Integer recipientId, String recipientRole);
}
